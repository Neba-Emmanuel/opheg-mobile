import { createDraftCoordinator } from "./encounter/draftCoordinator";
import { encounterIssues } from "./encounter/model";
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import * as SecureStore from "expo-secure-store";
import type { SQLiteDatabase } from "expo-sqlite";
import { api } from "./api";
import { entries, openStore, save, type Entry } from "./store";
import { sync } from "./sync";
type Session = { token: string; owner: number };
function useController() {
  const [session, setSession] = useState<Session | null>(null),
    [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [rows, setRows] = useState<Entry[]>([]),
    [form, setForm] = useState<Record<string, string>>({}),
    [consent, setConsent] = useState(false);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [online, setOnline] = useState(false),
    [loading, setLoading] = useState(true);
  const saving = useRef(false);
  const [draftStatus, setDraftStatus] = useState<
      "idle" | "saving" | "saved" | "error"
    >("idle"),
    [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const completingEncounter = useRef(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftWriter = useMemo(
    () =>
      db
        ? createDraftCoordinator((payload) =>
            db.runAsync(
              "INSERT OR REPLACE INTO drafts(id,payload) VALUES(1,?)",
              payload,
            ),
          )
        : null,
    [db],
  );
  const activeDraftWriter = useRef(draftWriter);
  activeDraftWriter.current = draftWriter;
  const currentDraft = useRef({ form, consent });
  currentDraft.current = { form, consent };
  function cancelDraftTimer() {
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = null;
  }
  async function persistDraft(
    payload: string,
    writer: NonNullable<typeof draftWriter>,
    revision: number,
  ) {
    try {
      await writer.write(payload, revision);
      if (
        activeDraftWriter.current === writer &&
        writer.revision === revision
      ) {
        setDraftStatus("saved");
        setDraftSavedAt(Date.now());
      }
    } catch (error) {
      if (activeDraftWriter.current === writer) setDraftStatus("error");
      throw error;
    }
  }
  useEffect(() => {
    cancelDraftTimer();
    if (
      !draftWriter ||
      completingEncounter.current ||
      (!Object.keys(form).length && !consent)
    ) {
      setDraftStatus("idle");
      setDraftSavedAt(null);
      return;
    }
    const payload = JSON.stringify({ form, consent }),
      revision = draftWriter.revision;
    setDraftStatus("saving");
    draftTimer.current = setTimeout(() => {
      void persistDraft(payload, draftWriter, revision).catch(() => {});
    }, 650);
    return cancelDraftTimer;
  }, [form, consent, draftWriter]);
  useEffect(() => {
    if (!draftWriter) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "inactive" && state !== "background") return;
      if (completingEncounter.current) return;
      const snapshot = currentDraft.current;
      if (!Object.keys(snapshot.form).length && !snapshot.consent) return;
      cancelDraftTimer();
      void persistDraft(
        JSON.stringify(snapshot),
        draftWriter,
        draftWriter.revision,
      ).catch(() => {});
    });
    return () => subscription.remove();
  }, [draftWriter]);
  async function activate(next: Session) {
    const store = await openStore(next.owner);
    const draft = await store.getFirstAsync<{ payload: string }>(
      "SELECT payload FROM drafts WHERE id=1",
    );
    if (draft) {
      const restored = JSON.parse(draft.payload);
      if (
        !restored ||
        typeof restored.form !== "object" ||
        !restored.form ||
        Array.isArray(restored.form) ||
        Object.values(restored.form).some(
          (value) => typeof value !== "string",
        ) ||
        typeof restored.consent !== "boolean"
      )
        throw new Error("The saved encounter draft could not be read.");
      setForm(restored.form);
      setConsent(restored.consent);
    }
    setRows(await entries(store));
    setDb(store);
    setSession(next);
  }
  useEffect(() => {
    if (Platform.OS === "web") {
      setLoading(false);
      return;
    }
    SecureStore.getItemAsync("central-session")
      .then((raw) => (raw ? activate(JSON.parse(raw)) : undefined))
      .catch(() =>
        setMessage(
          "Unable to open secure workspace. Local records have been retained.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    const sub = NetInfo.addEventListener((n) =>
      setOnline(n.isConnected === true && n.isInternetReachable !== false),
    );
    return sub;
  }, []);
  async function refresh() {
    if (db) setRows(await entries(db));
  }
  async function syncNow() {
    if (!db || !session) throw new Error("Sign in to sync saved records.");
    try {
      await sync(db, session.token);
    } finally {
      await refresh();
    }
  }
  useEffect(() => {
    if (!db || !session) return;
    let active = true;
    async function run() {
      try {
        await sync(db!, session!.token);
      } catch (e) {
        if (active) setMessage((e as Error).message);
      } finally {
        if (active) setRows(await entries(db!));
      }
    }
    void run();
    const net = NetInfo.addEventListener((n) => {
      if (n.isConnected) void run();
    });
    const app = AppState.addEventListener("change", (x) => {
      if (x === "active") void run();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void run();
    }, 15000);
    return () => {
      active = false;
      net();
      app.remove();
      clearInterval(timer);
    };
  }, [db, session]);
  async function action(work: () => Promise<void>) {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    try {
      await work();
      return true;
    } catch (e) {
      setMessage((e as Error).message);
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  async function requestCode(email: string) {
    const result = await api("/volunteer-portal/request-code", { email });
    if (!/^[a-f0-9]{64}$/.test(result.challengeId))
      throw new Error(
        "Unable to confirm your code request. Try again shortly.",
      );
    setMessage(result.message);
    return result as {
      challengeId: string;
      expiresInSeconds: number;
      resendAfterSeconds: number;
      message: string;
    };
  }
  async function loginWithCode(
    email: string,
    challengeId: string,
    code: string,
  ) {
    if (Platform.OS === "web")
      throw new Error("Secure field sign-in requires the Android or iOS app.");
    const result = await api("/volunteer-portal/verify-code", {
      email,
      challengeId,
      code,
    });
    if (
      !Number.isSafeInteger(result.accountId) ||
      result.accountId < 1 ||
      !/^[a-f0-9]{64}$/.test(result.token)
    )
      throw new Error("Unable to confirm your session. Request a new code.");
    if (session && result.accountId !== session.owner) {
      await api("/volunteer-portal/logout", {}, result.token).catch(() => {});
      throw new Error("Renew with the same volunteer account.");
    }
    const next = { token: result.token, owner: result.accountId };
    await SecureStore.setItemAsync("central-session", JSON.stringify(next), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    if (!session) await activate(next);
    else setSession(next);
    setMessage("Secure workspace opened.");
  }
  async function saveDraft() {
    if (!draftWriter)
      throw new Error("Sign in on the mobile app to save a draft.");
    cancelDraftTimer();
    setDraftStatus("saving");
    await persistDraft(
      JSON.stringify({ form, consent }),
      draftWriter,
      draftWriter.revision,
    );
    setMessage("Draft saved securely on this device.");
  }
  async function finalize() {
    if (!db || !draftWriter)
      throw new Error("Sign in on the mobile app to save encounters.");
    const issues = encounterIssues(form, consent);
    if (issues.length) throw new Error(issues[0].message);
    completingEncounter.current = true;
    cancelDraftTimer();
    try {
      await draftWriter.commit(() => save(db, form));
    } catch (error) {
      setDraftStatus("error");
      throw error;
    } finally {
      completingEncounter.current = false;
    }
    currentDraft.current = { form: {}, consent: false };
    setForm({});
    setConsent(false);
    setDraftStatus("idle");
    setDraftSavedAt(null);
    await refresh().catch(() => {});
    setMessage(
      "Encounter saved on device and queued for upload. The next encounter starts blank.",
    );
  }
  async function signOut() {
    if (!session) return;
    // Preserve unfinished fieldwork before revoking this device's session.
    if (Object.keys(form).length) await saveDraft();
    await api("/volunteer-portal/logout", {}, session.token);
    await SecureStore.deleteItemAsync("central-session");
    setSession(null);
    setDb(null);
    setRows([]);
    setForm({});
    setConsent(false);
    setMessage(
      "Signed out. Saved drafts and queued records stay encrypted on this device.",
    );
  }
  return {
    db,
    session,
    rows,
    form,
    setForm,
    consent,
    setConsent,
    draftStatus,
    draftSavedAt,
    message,
    setMessage,
    busy,
    loading,
    online,
    action,
    requestCode,
    loginWithCode,
    saveDraft,
    finalize,
    syncNow,
    signOut,
  };
}
const Context = createContext<ReturnType<typeof useController> | null>(null);
export function CentralProvider({ children }: { children: React.ReactNode }) {
  const value = useController();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCentral() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing CentralProvider");
  return value;
}

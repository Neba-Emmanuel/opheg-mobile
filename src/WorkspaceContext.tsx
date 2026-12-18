import { upsertVersion } from "./recordVersion";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import * as Crypto from "expo-crypto";
import { useCentral } from "./CentralContext";
import { request, ApiError } from "./api";
import {
  emptySnapshot,
  isSnapshot,
  moduleFor,
  type Kind,
  type Project,
  type Snapshot,
  type WorkspaceRecord,
  type MutationRecord,
} from "./workspace.types";
function useWorkspaceState() {
  const c = useCentral();
  const [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot),
    [selectedId, setSelectedId] = useState(""),
    [notice, notify] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [pending, setPending] = useState<Record<string, unknown> | null>(null);
  const identity = useRef(c.session?.owner),
    token = useRef(c.session?.token),
    outbox = useRef<Record<string, unknown> | null>(null),
    writing = useRef(false),
    reading = useRef<string | null>(null),
    generation = useRef(0),
    ready = useRef(0),
    readController = useRef<AbortController | null>(null),
    preparing = useRef(false);
  identity.current = c.session?.owner;
  token.current = c.session?.token;
  const selected =
    snapshot.projects.find((x) => x.id === selectedId) || snapshot.projects[0];
  async function refresh() {
    if (
      !c.session ||
      !c.db ||
      ready.current !== generation.current ||
      reading.current === c.session.token
    )
      return;
    const owner = c.session.owner,
      auth = c.session.token,
      epoch = generation.current;
    reading.current = auth;
    setLoading(true);
    const controller = new AbortController();
    readController.current = controller;
    try {
      const data = await request<Snapshot>("/central/bootstrap", {
        token: auth,
        signal: controller.signal,
      });
      if (!isSnapshot(data))
        throw new Error("The backend workspace response is invalid.");
      if (
        identity.current !== owner ||
        token.current !== auth ||
        epoch !== generation.current
      )
        return;
      await c.db.runAsync(
        "INSERT OR REPLACE INTO workspace_cache(id,payload) VALUES(1,?)",
        JSON.stringify(data),
      );
      if (
        identity.current !== owner ||
        token.current !== auth ||
        epoch !== generation.current
      )
        return;
      setSnapshot(data);
      setError("");
    } catch (e) {
      if (
        identity.current === owner &&
        token.current === auth &&
        epoch === generation.current
      ) {
        setError((e as Error).message);
        if (e instanceof ApiError && [401, 403].includes(e.status))
          setSnapshot(emptySnapshot());
      }
    } finally {
      if (reading.current === auth) reading.current = null;
      if (identity.current === owner && token.current === auth) {
        setLoading(false);
      }
    }
  }
  useEffect(() => {
    const epoch = ++generation.current;
    ready.current = 0;
    readController.current?.abort();
    setSnapshot(emptySnapshot());
    setSelectedId("");
    setError("");
    outbox.current = null;
    setPending(null);
    if (!c.db || !c.session) return;
    let active = true;
    const db = c.db;
    void (async () => {
      try {
        const cache = await db.getFirstAsync<{ payload: string }>(
          "SELECT payload FROM workspace_cache WHERE id=1",
        );
        const queued = await db.getFirstAsync<{ payload: string }>(
          "SELECT payload FROM workspace_outbox WHERE id=1",
        );
        if (!active || epoch !== generation.current) return;
        if (cache) {
          const data = JSON.parse(cache.payload);
          if (isSnapshot(data)) setSnapshot(data);
        }
        if (queued) {
          const data = JSON.parse(queued.payload);
          outbox.current = data;
          setPending(data);
        }
      } catch {
        if (active)
          setError(
            "Unable to read the saved workspace. Field encounters are retained.",
          );
        return;
      }
      if (active) {
        ready.current = epoch;
        await refresh();
      }
    })();
    return () => {
      active = false;
      readController.current?.abort();
    };
  }, [c.db, c.session?.owner, c.session?.token]);
  useEffect(() => {
    if (c.online) void refresh();
  }, [c.online, c.session?.token]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => sub.remove();
  }, [c.db, c.session?.token]);
  async function send(payload: Record<string, unknown>) {
    if (!c.session || !c.db)
      throw new Error("Sign in on the mobile app first.");
    if (writing.current)
      throw new Error("A workspace save is already running.");
    writing.current = true;
    setSaving(true);
    const db = c.db,
      owner = c.session.owner,
      auth = c.session.token;
    try {
      const response = await request<{ record: MutationRecord }>(
        "/central/mutations",
        { body: payload, token: auth },
      );
      if (
        !response.record ||
        (response.record.id !== payload.id && payload.operation !== "member")
      )
        throw new Error("The save acknowledgment is invalid.");
      await db.runAsync(
        "DELETE FROM workspace_outbox WHERE id=1 AND json_extract(payload,'$.mutationId')=?",
        String(payload.mutationId),
      );
      if (identity.current === owner && token.current === auth) {
        outbox.current = null;
        setPending(null);
        readController.current?.abort();
        reading.current = null;
        ready.current = ++generation.current;
        if (
          payload.operation === "create_project" ||
          payload.operation === "update_project"
        ) {
          const project = response.record as Project;
          setSnapshot((old) => ({
            ...old,
            projects: upsertVersion(old.projects, {
              ...project,
              role:
                old.projects.find((p) => p.id === project.id)?.role ||
                "manager",
            }),
          }));
        }
        void refresh();
      }
      return response.record;
    } catch (e) {
      if (
        e instanceof ApiError &&
        [400, 404, 405, 409, 410, 413, 422, 429].includes(e.status)
      ) {
        await db.runAsync(
          "DELETE FROM workspace_outbox WHERE id=1 AND json_extract(payload,'$.mutationId')=?",
          String(payload.mutationId),
        );
        if (identity.current === owner) {
          outbox.current = null;
          setPending(null);
        }
      }
      throw e;
    } finally {
      writing.current = false;
      if (identity.current === owner) setSaving(false);
    }
  }
  async function mutate(change: Record<string, unknown>) {
    if (!c.session || !c.db)
      throw new Error("Sign in to save workspace changes.");
    if (ready.current !== generation.current)
      throw new Error(
        "The saved workspace is still opening. Wait for it to load before saving.",
      );
    if (!c.online)
      throw new Error(
        "Connect to save this workspace change. Field encounters can still be collected offline.",
      );
    if (preparing.current || writing.current)
      throw new Error("A workspace save is already running.");
    if (outbox.current)
      throw new Error(
        "An earlier save needs confirmation. Use Retry pending save before making another change.",
      );
    preparing.current = true;
    const payload = JSON.parse(
      JSON.stringify({ ...change, mutationId: Crypto.randomUUID() }),
    );
    try {
      await c.db.runAsync(
        "INSERT OR REPLACE INTO workspace_outbox(id,payload) VALUES(1,?)",
        JSON.stringify(payload),
      );
      outbox.current = payload;
      setPending(payload);
    } finally {
      preparing.current = false;
    }
    return send(payload);
  }
  async function retryPending() {
    if (!outbox.current) return;
    return send(outbox.current);
  }
  async function fetchRecords(
    projectId: string,
    kind: Kind,
    cursor?: string,
    signal?: AbortSignal,
  ) {
    if (!c.session) throw new Error("Sign in to view project records.");
    return request<{ items: WorkspaceRecord[]; nextCursor: string | null }>(
      `/central/records?projectId=${encodeURIComponent(projectId)}&kind=${kind}${cursor ? "&cursor=" + encodeURIComponent(cursor) : ""}`,
      { token: c.session.token, signal },
    );
  }
  async function roster() {
    if (!c.session || !selected) throw new Error("Select a project.");
    return request<{
      items: {
        account_id: number;
        role: string;
        displayName: string;
        volunteerId: string;
      }[];
    }>(`/central/members?projectId=${selected.id}`, { token: c.session.token });
  }
  function can(
    kind: Kind,
    action: "read" | "write" | "approve" = "read",
    project = selected,
  ) {
    if (!c.session || !project) return false;
    const area = moduleFor(kind);
    if (!area) return action === "read" || project.role === "manager";
    const grant = snapshot.access.find((x) => x.module === area)?.level;
    return action === "approve"
      ? grant === "approver"
      : action === "write"
        ? grant === "editor" || grant === "approver"
        : !!grant;
  }
  return {
    snapshot,
    projects: snapshot.projects,
    selected,
    setSelected: (p: Project) => setSelectedId(p.id),
    selectedId,
    setSelectedId,
    notice,
    notify,
    error,
    loading,
    saving,
    pending,
    refresh,
    mutate,
    retryPending,
    fetchRecords,
    roster,
    can,
  };
}
const Context = createContext<ReturnType<typeof useWorkspaceState> | null>(
  null,
);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  return (
    <Context.Provider value={useWorkspaceState()}>{children}</Context.Provider>
  );
}
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing WorkspaceProvider");
  return value;
}

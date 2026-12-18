// Serialize draft writes with completion. Older queued/timed writes cannot
// recreate a draft after the final encounter has committed and cleared it.
export function createDraftCoordinator(
  write: (payload: string) => Promise<unknown>,
) {
  let revision = 0;
  let tail: Promise<unknown> = Promise.resolve();
  function append<T>(work: () => Promise<T>): Promise<T> {
    const result = tail.then(work);
    tail = result.catch(() => {});
    return result;
  }
  return {
    get revision() {
      return revision;
    },
    write(payload: string, expectedRevision = revision) {
      return append(async () => {
        if (expectedRevision === revision) await write(payload);
      });
    },
    commit<T>(work: () => Promise<T>) {
      revision++;
      return append(work);
    },
  };
}

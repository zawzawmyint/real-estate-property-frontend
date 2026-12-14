export type GuardFlags = {
  dirty?: boolean;
  pending?: boolean;
  uncertain?: boolean;
  sensitiveToken?: boolean;
};
export function createLocaleGuard() {
  const owners = new Map<symbol, GuardFlags>();
  let deciding = false;
  const blocked = () =>
    Array.from(owners.values()).some(
      (flags) => flags.pending || flags.uncertain || flags.sensitiveToken,
    );
  return {
    register(owner: symbol, flags: GuardFlags) {
      owners.set(owner, flags);
    },
    remove(owner: symbol) {
      owners.delete(owner);
    },
    async request(
      confirmDiscard: () => boolean | Promise<boolean>,
      navigate: () => void | boolean,
    ) {
      if (deciding || blocked()) return false;
      deciding = true;
      try {
        if (
          Array.from(owners.values()).some((flags) => flags.dirty) &&
          !(await confirmDiscard())
        )
          return false;
        if (blocked()) return false;
        return navigate() !== false;
      } finally {
        deciding = false;
      }
    },
  };
}

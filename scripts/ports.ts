export function ports(slot: string | undefined) {
  if (!slot || !/^\d$/.test(slot)) throw new Error("Invalid DEV_SLOT");
  const start = 28400 + Number(slot) * 4;
  return [start, start + 1, start + 2, start + 3] as const;
}

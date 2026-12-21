export function coverageForPayment(
  input:
    | { kind: "person"; userId: string }
    | { kind: "group"; memberIds: string[] },
) {
  if (input.kind === "person") {
    return [input.userId];
  }
  return [...new Set(input.memberIds)];
}

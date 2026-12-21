export function acceptInvite({
  inviteEmail,
  accountEmail,
  accountExists,
  alreadyMember,
}: {
  inviteEmail: string;
  accountEmail: string;
  accountExists: boolean;
  alreadyMember: boolean;
}) {
  if (inviteEmail.toLowerCase() !== accountEmail.toLowerCase()) {
    throw new Error(
      "This invite is for a different email. Sign in with the invited email, then open the invite again.",
    );
  }
  return {
    createAccount: !accountExists,
    addMembership: !alreadyMember,
  };
}

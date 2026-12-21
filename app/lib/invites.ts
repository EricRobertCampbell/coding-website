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
      "This invitation is for a different email. Please sign in with the invited email, then open the invitation again.",
    );
  }
  return {
    createAccount: !accountExists,
    addMembership: !alreadyMember,
  };
}

/**
 * H5. Brand and account isolation, as a pure rule the publish path calls.
 *
 * The database already makes a wrong pairing unrepresentable (migration 0014's
 * composite foreign key). This is the belt to those braces: a RecipeFix
 * placement may resolve only to a RecipeFix account id, and the account the
 * owner approved (the signed identity) must be the account being used.
 */
export class PlacementIsolationViolation extends Error {
  constructor(reason: string) {
    super(`Refusing to publish: ${reason}`);
    this.name = 'PlacementIsolationViolation';
  }
}

export interface PlacementIsolationInput {
  /** The brand (product id) the placement belongs to. */
  brand: string;
  persona: 'founder' | 'brand';
  /** The account row actually resolved for the placement. */
  account: { id: string; productId: string; persona: 'founder' | 'brand' };
  /** The account id the owner approved (from the signed snapshot identity). */
  approvedAccountId: string;
  /** The brand the owner approved (from the signed snapshot). */
  approvedBrand: string;
}

export function assertPlacementIsolation(input: PlacementIsolationInput): void {
  const { brand, persona, account } = input;
  if (input.approvedBrand !== brand) throw new PlacementIsolationViolation(`the approval is for brand '${input.approvedBrand}' but the placement belongs to '${brand}'.`);
  if (input.approvedAccountId !== account.id) throw new PlacementIsolationViolation(`the approval is for account ${input.approvedAccountId} but the placement resolved to ${account.id}.`);
  if (account.persona !== persona) throw new PlacementIsolationViolation(`a ${persona} placement cannot use a ${account.persona} account.`);
  if (persona === 'brand' && account.productId !== brand) {
    throw new PlacementIsolationViolation(`a '${brand}' placement resolved to an account owned by '${account.productId}'. No product posts from another product's account.`);
  }
}

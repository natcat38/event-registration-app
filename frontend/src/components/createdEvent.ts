/** What the page needs to confirm a save. The address is shown so staff can spot a wrong postal code. */
export interface CreatedEvent {
  name: string;
  address: string;
}

// Only the code address_lookup_failed may blame the postal code check: any other 500 could be the database.
export const ADDRESS_LOOKUP_FAILED_MESSAGE =
  "We couldn't save the event because the postal code check is unavailable right now. Your details are kept; try again in a minute.";
export const SAVE_FAILED_MESSAGE =
  "We couldn't save the event just now. Your details are kept; try again in a minute.";

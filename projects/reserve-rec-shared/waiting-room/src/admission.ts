/** The admission waitingroom.js stores for the app after a claim. */
export interface AdmissionContext {
  facilityKey: string;
  dateKey: string;
  /** Server seconds. */
  tokenExpiry: number;
  admittedAt: number;
}

/** The cart item fields that name a facility's queue. */
export interface CartItemRef {
  collectionId: string;
  activityType: string;
  activityId: string;
  startDate: string;
}

export function facilityKeyOf(item: CartItemRef): string {
  return `${item.collectionId}#${item.activityType}#${item.activityId}`;
}

/** The id of the queue that granted the admission, as the API builds it. */
export function queueIdOf(admission: Pick<AdmissionContext, 'facilityKey' | 'dateKey'>): string {
  return `QUEUE#${admission.facilityKey}#${admission.dateKey}`;
}

/** True when the admission is for this item's facility and date. Expiry is checked by WaitingRoomService.isExpired. */
export function admissionCovers(admission: AdmissionContext | null, item: CartItemRef): admission is AdmissionContext {
  return !!admission && admission.facilityKey === facilityKeyOf(item) && admission.dateKey === item.startDate;
}

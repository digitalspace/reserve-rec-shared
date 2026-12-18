import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CartItemRef } from './admission';

/** What the waiting room needs from the app it runs in; each app passes one class to provideWaitingRoom. */
export interface WaitingRoomHost {
  /** A GET through the app's API client. */
  get(path: string, params: object): Observable<unknown>;
  /** A POST through the app's API client. */
  post(path: string, body: object): Observable<unknown>;
  signedIn(): boolean;
  /** The first cart item held for a waiting room, if any. */
  waitingRoomCartItem(): CartItemRef | undefined;
  /** The Cognito app client id, once the app's config has loaded. */
  cognitoClientId(): string | undefined;
  /** Shows the app's loading overlay and returns the function that hides it again. */
  showRedirectOverlay(): () => void;
}

export const WAITING_ROOM_HOST = new InjectionToken<WaitingRoomHost>('WAITING_ROOM_HOST');

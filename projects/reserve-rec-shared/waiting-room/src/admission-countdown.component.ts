import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { WaitingRoomService } from './waiting-room.service';

// No visible output: the cart timer is the only checkout timer.
// This keeps the waiting-room admission alive and clears it once expired.
@Component({
  selector: 'lib-admission-countdown',
  template: '',
})
export class AdmissionCountdownComponent implements OnInit, OnDestroy {
  private waitingRoomService = inject(WaitingRoomService);
  private tickInterval?: ReturnType<typeof setInterval>;
  private heartbeatInterval?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    const admission = this.waitingRoomService.getAdmission();
    if (!admission) return;
    if (this.waitingRoomService.isExpired(admission)) {
      this.waitingRoomService.clearAdmission();
      return;
    }
    this.tickInterval = setInterval(() => this.tick(), 1000);
    this.heartbeatInterval = setInterval(() => this.waitingRoomService.sendHeartbeat(), 5 * 60 * 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.tickInterval);
    clearInterval(this.heartbeatInterval);
  }

  private tick(): void {
    const admission = this.waitingRoomService.getAdmission();
    if (!admission) return;
    if (this.waitingRoomService.isExpired(admission)) {
      this.waitingRoomService.clearAdmission();
      this.ngOnDestroy();
    }
  }
}

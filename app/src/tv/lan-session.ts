import { LAN_RECONNECT_WINDOW_MS } from './constants.ts';

export type LanAuthResult =
  | { ok: true; token: string }
  | { ok: false; reason: 'inactive' | 'invalid_pin' | 'tv_occupied' };

export type LanReconnectResult =
  | { ok: true; token: string }
  | { ok: false; reason: 'inactive' | 'invalid_token' | 'token_expired' | 'tv_occupied' };

export function generateFourDigitPin(rng: () => number = Math.random): string {
  const n = Math.floor(Math.max(0, Math.min(0.999999999, rng())) * 10000);
  return String(n).padStart(4, '0');
}

function generateSessionToken(rng: () => number = Math.random): string {
  const partA = Math.floor(rng() * 0xffffffff)
    .toString(16)
    .padStart(8, '0');
  const partB = Math.floor(rng() * 0xffffffff)
    .toString(16)
    .padStart(8, '0');
  return `${partA}${partB}${Date.now().toString(36)}`;
}

/**
 * Pure state machine enforcing:
 * - A fresh 4-digit PIN each time LAN sharing starts
 * - Strictly 1 connected TV at a time (rejects any 2nd TV)
 * - Auto-reconnect without re-entering PIN when disconnected < 30 minutes
 * - Requiring PIN again when disconnected >= 30 minutes
 */
export class LanSessionGate {
  private active = false;
  private pin: string | null = null;
  private token: string | null = null;
  private activeClientId: string | null = null;
  private disconnectedAtMs: number | null = null;
  private readonly rng: () => number;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  startSession(): { pin: string } {
    this.active = true;
    this.pin = generateFourDigitPin(this.rng);
    this.token = null;
    this.activeClientId = null;
    this.disconnectedAtMs = null;
    return { pin: this.pin };
  }

  stopSession(): void {
    this.active = false;
    this.pin = null;
    this.token = null;
    this.activeClientId = null;
    this.disconnectedAtMs = null;
  }

  getPin(): string | null {
    return this.pin;
  }

  isClientConnected(): boolean {
    return this.active && this.activeClientId !== null;
  }

  getActiveClientId(): string | null {
    return this.activeClientId;
  }

  authenticateWithPin(pinInput: string, clientId: string): LanAuthResult {
    if (!this.active || !this.pin) {
      return { ok: false, reason: 'inactive' };
    }
    const normalized = pinInput.trim();
    if (normalized !== this.pin) {
      return { ok: false, reason: 'invalid_pin' };
    }
    if (this.activeClientId !== null && this.activeClientId !== clientId) {
      return { ok: false, reason: 'tv_occupied' };
    }
    this.token = this.token ?? generateSessionToken(this.rng);
    this.activeClientId = clientId;
    this.disconnectedAtMs = null;
    return { ok: true, token: this.token };
  }

  markClientDisconnected(clientId: string, nowMs: number): void {
    if (this.activeClientId !== clientId) return;
    this.activeClientId = null;
    this.disconnectedAtMs = nowMs;
  }

  reconnectWithToken(tokenInput: string, clientId: string, nowMs: number): LanReconnectResult {
    if (!this.active || !this.token) {
      return { ok: false, reason: 'inactive' };
    }
    if (tokenInput !== this.token) {
      return { ok: false, reason: 'invalid_token' };
    }
    if (this.activeClientId !== null && this.activeClientId !== clientId) {
      return { ok: false, reason: 'tv_occupied' };
    }
    if (
      this.disconnectedAtMs !== null &&
      nowMs - this.disconnectedAtMs >= LAN_RECONNECT_WINDOW_MS
    ) {
      return { ok: false, reason: 'token_expired' };
    }
    this.activeClientId = clientId;
    this.disconnectedAtMs = null;
    return { ok: true, token: this.token };
  }

  isAuthorizedToken(tokenInput: string | null | undefined): boolean {
    return this.active && this.token !== null && tokenInput === this.token;
  }
}

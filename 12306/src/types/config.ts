export interface SeatOption {
  index: number;
  text: string;
}

export interface Passenger {
  passenger_name: string;
  passenger_uuid: string;
}

export interface TicketConfig {
  preferredTrains: string[];
  preferredSeats: SeatOption[];
  selectedPassengers: Passenger[];
  interval: number;
}

export const DEFAULT_CONFIG: TicketConfig = {
  preferredTrains: [],
  preferredSeats: [],
  selectedPassengers: [],
  interval: 100,
};

export interface TicketStatus {
  isRunning: boolean;
  logs: string[];
  lastCheckTime?: number;
}


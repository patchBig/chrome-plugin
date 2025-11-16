export enum MessageType {
  TOGGLE_SIDEBAR = 'toggleSidebar',
  START_TICKET_MONITOR = 'startTicketMonitor',
  STOP_TICKET_MONITOR = 'stopTicketMonitor',
  SAVE_CONFIG = 'saveConfig',
  LOAD_CONFIG = 'loadConfig',
  TICKET_STATUS_UPDATE = 'ticketStatusUpdate',
}

export interface Message {
  type: MessageType;
  data?: any;
}

export interface MessageResponse {
  success: boolean;
  data?: any;
  error?: string;
}


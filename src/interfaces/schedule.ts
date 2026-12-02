export interface EnrichedSlot {
  id: string;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  title: string;
  description: string;
  track: string;
  time: string;
  duration: string;
  pillClass: string;
  dotColor: string;
}

export interface DaySchedule {
  day: string;
  date: string;
  slots: EnrichedSlot[];
}

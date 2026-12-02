export interface ScannedUser {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  university: string;
  displayPicture: string;
  teamCode: string;
  teamName: string;
  payment_status: string;
}

export interface CheckinRecord {
  id: string;
  userId: string;
  teamCode: string;
  type: string;
  timestamp: any;
  scannedBy: string;
  location: string;
}

export interface UserStats {
  userId: string;
  name: string;
  email: string;
  teamCode: string;
  teamName: string;
  checkIns: CheckinRecord[];
  checkOuts: CheckinRecord[];
  swagDelivered: boolean;
  photoboothCount: number;
}

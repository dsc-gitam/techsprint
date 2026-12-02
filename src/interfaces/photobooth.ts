export interface PhotoboothUserData {
  firstName: string;
  lastName: string;
  teamCode: string;
  teamName: string;
  classroom: string;
}

export interface Photo {
  id: string;
  userName: string;
  teamName: string;
  classroom: string;
  photoUrl: string;
  printedAt: any;
}

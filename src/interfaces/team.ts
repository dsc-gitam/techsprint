export interface TeamManagerProps {
  userUid: string;
  teamId?: string;
  onTeamUpdate: (newTeamId: string) => void;
}

export interface TeamMember {
  uid: string;
  displayName: string;
  photoURL: string;
}

export interface Team {
  id: string;
  name: string;
  leaderId: string;
  members: string[]; // UIDs
  code: string; // Join code
}

import type { User } from "firebase/auth";

export interface ProfileModalProps {
  user: User;
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

export interface ProfileTeamMember {
  label: string;
  lastName: string;
  userId: string;
  image: string;
  profession: string;
  email: string;
  gender: string;
}

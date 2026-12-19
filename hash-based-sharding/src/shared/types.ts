export interface User {
  userId: string;
  name: string;
  email: string;
}

export interface ShardUser extends User {
  createdAt: string;
}
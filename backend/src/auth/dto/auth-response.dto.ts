export class AuthResponseDto {
  id!: string;
  email!: string;
  role!: 'USER' | 'ADMIN';
}

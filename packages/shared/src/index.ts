export const SHARED_CONSTANT = "Hello from Shared";
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

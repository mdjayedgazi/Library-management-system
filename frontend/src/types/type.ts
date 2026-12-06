export interface Book {
  id: number
  title: string
  author: string
  category: string
  description: string
  price: number
  total_copies: number
  available_copies: number
  cover_image: string
  created_at: number
}

export type NavbarUser = {
  name?: string | null
  email?: string | null
  /** Absolute URL of the avatar image, or null when the user has none. */
  image?: string | null
}

export type NavbarProps = {
  isAuthenticated: boolean
  user: NavbarUser | null
  onLogout: () => void | Promise<void>
}

export type RegisterRequest = {
  first_name: string
  last_name: string
  email: string
  password: string
}

// Backend registration response
export type RegisterResponse = {
  first_name: string
  last_name: string
  username: string
  email: string
  role: string
  is_active: boolean
  phone_number?: string | null
}

// Frontend form values
export type SignUpValues = {
  first_name: string
  last_name: string
  email: string
  password: string
  confirm_password: string
}

// FastAPI validation error
export type ValidationError = {
  loc?: (string | number)[]
  msg?: string
}

// Login page
export type LoginResponse = {
  access_token: string
  token_type: string
}

export type LoginError = {
  detail?: string | ValidationError[]
}

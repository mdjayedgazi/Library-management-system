import SignUp from '../components/SignUp.tsx'

// CHANGED: components/SignUp.tsx is now a self-contained registration form
// (it posts to /auth/register itself). The old version of this page passed
// props such as title/fields/values that the component no longer accepts,
// which broke signup and the type check. Rendering the form directly fixes it.
const SignUpPage = () => <SignUp />

export default SignUpPage

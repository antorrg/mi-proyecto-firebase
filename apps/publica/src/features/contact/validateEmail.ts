
type EmailData = {
    email?: string | undefined
    issue?: string | undefined
    message?: string | undefined
}

export const validateEmail = (input: EmailData): EmailData => {
  const errors: EmailData = { email: '', issue: '', message: '' }
  if (!input.email) errors.email = 'Email es requerido'
  else if (!/\S+@\S+\.\S+/.test(input.email)) errors.email = 'Email es invalido'
  if (!input.issue) errors.issue = 'Asunto es requerido'
  if (input.issue!.length < 4) errors.issue = 'Asunto muy corto'
  if (!input.message) errors.message = 'Mensaje es requerido'
  if (input.message!.includes('<script>')) errors.message = 'Mensaje es invalido'
  if (input.message!.length < 20) errors.message = 'Mensaje es muy corto'
  if (input.message!.length > 1000) errors.message = 'Mensaje es muy largo'
  return errors
}
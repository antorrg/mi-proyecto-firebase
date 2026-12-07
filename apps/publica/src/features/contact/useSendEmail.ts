import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import type { IContactMessage } from '@mi-app/types'
import { sendContactEmail } from '../../api/contact.api'
import { validateEmail } from './validateEmail'

const initialForm: IContactMessage = {
  email: '',
  issue: '',
  message: '',
  website: ''
}

const initialErrors = {
  email: '',
  issue: '',
  message: ''
}

export function useSendEmail() {
  const navigate = useNavigate()

  const [form, setForm] = useState<IContactMessage>(initialForm)
  const [errors, setErrors] = useState(initialErrors)
  const [touched, setTouched] = useState({
    email: false,
    issue: false,
    message: false
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Estados de los modales
  const [showConfirmSend, setShowConfirmSend] = useState(false)
  const [showConfirmCancel, setShowConfirmCancel] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [showFailModal, setShowFailModal] = useState(false)
  const [failMessage, setFailMessage] = useState('No se pudo enviar el mensaje. Intente nuevamente.')

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    const nextForm = { ...form, [name]: value }
    setForm(nextForm)

    if (name === 'email' || name === 'issue' || name === 'message') {
      setTouched((prev) => ({ ...prev, [name]: true }))
      const validationErrors = validateEmail(nextForm)
      setErrors({
        email: validationErrors.email ?? '',
        issue: validationErrors.issue ?? '',
        message: validationErrors.message ?? ''
      })
    }
  }

  const currentValidation = validateEmail(form)
  const isFormValid =
    !currentValidation.email && !currentValidation.issue && !currentValidation.message

  const hasUnsavedContent =
    form.email.trim() !== '' || form.issue.trim() !== '' || form.message.trim() !== ''

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const validationErrors = validateEmail(form)
    setTouched({ email: true, issue: true, message: true })
    setErrors({
      email: validationErrors.email ?? '',
      issue: validationErrors.issue ?? '',
      message: validationErrors.message ?? ''
    })

    if (validationErrors.email || validationErrors.issue || validationErrors.message) {
      return
    }

    setShowConfirmSend(true)
  }

  const handleConfirmSend = async() => {
    setShowConfirmSend(false)
    try {
      setIsSubmitting(true)
      await sendContactEmail(form)
      setShowSuccessModal(true)
      setForm(initialForm)
      setErrors(initialErrors)
      setTouched({ email: false, issue: false, message: false })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Ocurrió un error al enviar el mensaje.'
      setFailMessage(msg)
      setShowFailModal(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelClick = () => {
    if (hasUnsavedContent) {
      setShowConfirmCancel(true)
    } else {
      navigate('/')
    }
  }

  const handleConfirmCancel = () => {
    setShowConfirmCancel(false)
    setForm(initialForm)
    setErrors(initialErrors)
    setTouched({ email: false, issue: false, message: false })
    navigate('/')
  }

  const handleSuccessAccept = () => {
    setShowSuccessModal(false)
    navigate('/')
  }

  return {
    form,
    errors,
    touched,
    isSubmitting,
    isFormValid,
    showConfirmSend,
    setShowConfirmSend,
    showConfirmCancel,
    setShowConfirmCancel,
    showSuccessModal,
    showFailModal,
    setShowFailModal,
    failMessage,
    handleChange,
    handleSubmit,
    handleConfirmSend,
    handleCancelClick,
    handleConfirmCancel,
    handleSuccessAccept
  }
}

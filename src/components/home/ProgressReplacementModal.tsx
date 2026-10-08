'use client'

import { ConfirmationModal } from '@/components/modals/ConfirmationModal'

type Props = {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ProgressReplacementModal({ isOpen, onConfirm, onCancel }: Props) {
  return (
    <ConfirmationModal
      isOpen={isOpen}
      title="Replace saved progress?"
      message="You have saved progress. Choosing another curriculum or creating a custom program will replace it, and your current grades will be lost from this workspace."
      confirmText="Continue"
      cancelText="Keep progress"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}

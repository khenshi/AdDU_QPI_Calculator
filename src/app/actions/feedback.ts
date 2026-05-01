'use server'

import { prisma } from '@/lib/prisma'

export async function submitFeedback(content: string) {
  try {
    if (!content.trim()) throw new Error('Content is required')
    
    await prisma.feedback.create({
      data: { content: content.trim() }
    })
    
    return { success: true }
  } catch (error) {
    console.error('Feedback submission error:', error)
    return { success: false, error: 'Could not save feedback' }
  }
}

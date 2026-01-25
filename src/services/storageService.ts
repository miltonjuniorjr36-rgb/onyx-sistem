import { supabase } from '@/lib/supabase/client'

export const uploadAttachment = async (file: File) => {
  const fileExt = file.name.split('.').pop()
  const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`
  const filePath = `${fileName}`

  const { error: uploadError } = await supabase.storage
    .from('attachments')
    .upload(filePath, file)

  if (uploadError) {
    console.error('Error uploading file:', uploadError)
    throw uploadError
  }

  const { data } = supabase.storage.from('attachments').getPublicUrl(filePath)

  return {
    name: file.name,
    url: data.publicUrl,
    type: file.type,
  }
}

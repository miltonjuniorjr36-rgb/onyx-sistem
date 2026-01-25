import { supabase } from '@/lib/supabase/client'

const BUCKET_NAME = 'attachments'

export const uploadAttachment = async (file: File) => {
  const fileExt = file.name.split('.').pop()
  const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`
  const filePath = `${fileName}`

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file)

  if (error) {
    throw error
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath)

  return {
    name: file.name,
    url: publicUrl,
    type: file.type,
  }
}

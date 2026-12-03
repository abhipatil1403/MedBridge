import { supabaseAdmin } from '@/lib/supabase/admin';

export interface CreateNotificationParams {
  userId: string;
  title: string;
  body: string;
  linkUrl?: string | null;
}

/**
 * Creates an in-app notification in public.notifications
 */
export async function createNotification({
  userId,
  title,
  body,
  linkUrl,
}: CreateNotificationParams) {
  try {
    if (!userId || !title || !body) {
      console.warn('Skipping notification: missing userId, title, or body');
      return null;
    }

    const { data, error } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        body,
        link_url: linkUrl || null,
        is_read: false,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Failed to create notification:', error.message);
      return null;
    }

    return data;
  } catch (err: any) {
    console.error('Unexpected error creating notification:', err.message);
    return null;
  }
}

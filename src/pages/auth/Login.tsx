import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { supabase } from '@/lib/supabase/client'
import { logService } from '@/services/logService'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { session, user, isLoading: authLoading } = useAuth()
  const [isLoading, setIsLoading] = useState(false)

  // Default redirect path
  const from = location.state?.from?.pathname || '/'

  // Redirect if already logged in and auth is fully loaded
  useEffect(() => {
    if (!authLoading && session && user) {
      navigate(from, { replace: true })
    }
  }, [session, user, authLoading, navigate, from])

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const checkUserExists = async (email: string) => {
    try {
      // Check public profiles to hint if user exists (admin troubleshooting)
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .maybeSingle()
      return !!data
    } catch {
      return false
    }
  }

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setIsLoading(true)

    // Normalize input: trim and lowercase to ensure resilience
    const normalizedEmail = values.email.toLowerCase().trim()
    const password = values.password

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: password,
      })

      if (error) {
        console.error('Auth error:', error)

        let errorMessage = 'Failed to sign in'
        let detailedError = error.message

        // Handle generic 400 'Invalid login credentials' with clearer UI message
        if (error.message === 'Invalid login credentials') {
          errorMessage = 'Invalid email or password'

          // Optional: Add advanced debug info to logs only, not to user
          const userExists = await checkUserExists(normalizedEmail)
          detailedError = userExists
            ? 'User profile exists, but credentials failed (Wrong Password or Provider)'
            : 'User profile not found or not accessible'
        } else if (error.message.includes('Email not confirmed')) {
          errorMessage = 'Please confirm your email address before signing in.'
        } else if (error.message.includes('Too many requests')) {
          errorMessage = 'Too many failed attempts. Please try again later.'
        } else if (
          error.message.includes('fetch') ||
          error.message.includes('network')
        ) {
          errorMessage = 'Network error. Please check your internet connection.'
        }

        toast.error(errorMessage)

        // Log the failed attempt
        await logService.logAuthEvent(
          'Login Failed',
          `Failed login attempt: ${detailedError}`,
          normalizedEmail,
        )
        return
      }

      if (!data.session) {
        toast.error('Unable to establish session. Please try again.')
        return
      }

      // Successful login
      await logService.logAuthEvent(
        'Login Success',
        'User successfully logged in',
        normalizedEmail,
      )

      toast.success('Welcome back!')

      // Navigation is handled by the useEffect watching 'session',
      // but we force a state update here to ensure UI responsiveness if needed
    } catch (error) {
      console.error('Unexpected login error:', error)
      toast.error(
        'An unexpected error occurred. Please check your connection and try again.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-zinc-900 p-4">
      <Card className="w-full max-w-md animate-in fade-in zoom-in-95 duration-300 shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Welcome Back</CardTitle>
          <CardDescription className="text-center">
            Sign in to your account to continue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="name@example.com"
                        {...field}
                        disabled={isLoading}
                        autoComplete="email"
                        type="email"
                        onChange={(e) =>
                          field.onChange(e.target.value.toLowerCase().trim())
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        {...field}
                        disabled={isLoading}
                        autoComplete="current-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="text-right">
                <Button
                  variant="link"
                  className="px-0 font-normal"
                  onClick={() => navigate('/forgot-password')}
                  type="button"
                >
                  Forgot password?
                </Button>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign In
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}

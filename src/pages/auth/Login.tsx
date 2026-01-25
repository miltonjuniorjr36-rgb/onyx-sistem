import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { supabase } from '@/lib/supabase/client'
import { logService } from '@/services/logService'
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
  const [isLoading, setIsLoading] = useState(false)
  const from = location.state?.from?.pathname || '/'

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
        .single()
      return !!data
    } catch {
      return false
    }
  }

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setIsLoading(true)
    const normalizedEmail = values.email.toLowerCase().trim()

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: values.password,
      })

      if (error) {
        console.error('Auth error:', error)

        let errorMessage = 'Failed to sign in'
        let detailedError = error.message

        if (error.message === 'Invalid login credentials') {
          // Advanced troubleshooting logic
          const userExists = await checkUserExists(normalizedEmail)
          if (userExists) {
            errorMessage = 'Incorrect password'
            detailedError = 'User exists, password mismatch'
          } else {
            errorMessage = 'User not found'
            detailedError = 'No profile found for this email'
          }
        }

        toast.error(errorMessage)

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

      await logService.logAuthEvent(
        'Login Success',
        'User successfully logged in',
        normalizedEmail,
      )

      navigate(from, { replace: true })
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
      <Card className="w-full max-w-md">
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

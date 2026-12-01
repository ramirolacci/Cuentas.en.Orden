import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Logo } from '@/components/layout/AppShell'

/**
 * Política de privacidad pública (requisito obligatorio de Google Play Store y Apple App Store).
 * Accesible en /privacidad incluso sin iniciar sesión.
 */
export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-5 animate-fade-up">
      <div className="flex items-center justify-between">
        <Logo />
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          <ArrowLeft className="size-4" /> Volver a la app
        </Link>
      </div>

      <Card className="space-y-4 p-6">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
            <ShieldCheck className="size-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">Política de Privacidad</h1>
            <p className="text-xs text-muted-foreground">Última actualización: Diciembre 2026</p>
          </div>
        </div>

        <section className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-bold text-foreground">1. Qué datos recopilamos</h2>
          <p>
            <strong>Cuentas en Orden</strong> recopila únicamente los datos necesarios para brindar el servicio de
            administración financiera en pareja: tu dirección de correo electrónico, nombre visible y los registros
            financieros que cargás voluntariamente (cuentas, categorías, movimientos, presupuestos, gastos fijos y metas
            de ahorro).
          </p>
        </section>

        <section className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-bold text-foreground">2. Cómo protegemos tus datos</h2>
          <p>
            Todos los datos se almacenan encriptados en tránsito (HTTPS/TLS) y en reposo en infraestructura de Supabase
            (PostgreSQL) con políticas estrictas de seguridad por fila (Row Level Security), garantizando que únicamente
            los integrantes autenticados de tu hogar puedan ver o modificar tu información.
          </p>
        </section>

        <section className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-bold text-foreground">3. Sin publicidad ni venta de datos</h2>
          <p>
            No mostramos anuncios ni vendemos, alquilamos ni compartimos tu información personal o financiera con
            terceros. Las cotizaciones de moneda se consultan de forma anónima sin enviar ningún dato del usuario.
          </p>
        </section>

        <section className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-bold text-foreground">4. Exportación y eliminación de cuenta</h2>
          <p>
            Podés exportar todos tus movimientos en formato CSV en cualquier momento desde la sección Reportes. También
            podés solicitar la eliminación completa de tu cuenta y todos los datos asociados escribiendo al soporte de la
            aplicación.
          </p>
        </section>
      </Card>
    </div>
  )
}

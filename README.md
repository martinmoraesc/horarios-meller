# Horarios Meller

Web para que el equipo de La Barra y Kul cargue sus horarios semana a semana. El sistema exige cubrir los mínimos por hora (fines de semana y tardecita pesan más), guarda todo y le manda a Martín un resumen por mail con CSV para compararlo con el reloj.

## Cómo publicarla (15 minutos)

1. Subí esta carpeta a un repositorio de GitHub (privado está bien).
2. En vercel.com: **Add New > Project**, elegí el repo y **Deploy**. No hace falta configurar nada de build.
3. En el proyecto: **Storage > Create > Upstash Redis** (Marketplace, plan gratis) y conectalo al proyecto. Vercel agrega solo las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`.
4. En **Settings > Environment Variables** cargá:
   - `APP_SECRET`: un texto largo al azar (firma las sesiones).
   - `CRON_SECRET`: otro texto largo al azar (protege los envíos automáticos).
   - `RESEND_API_KEY`: clave de resend.com (gratis). Con el remitente de prueba solo se puede mandar a tu mail, que es lo que necesitamos.
   - `MAIL_TO`: martinmoraesc@gmail.com
5. **Redeploy** (Deployments > ... > Redeploy).
6. Entrá a la web y tocá "Soy Martín": la primera vez te pide crear tu clave de administrador (mínimo 6 caracteres). Hacelo enseguida, antes de pasar el link a nadie.

**PIN del equipo:** todos arrancan con **0000**. La primera vez que entran la web les ofrece elegir uno propio (pueden decir "Ahora no") y después lo cambian cuando quieran con "Cambiar PIN". Desde **Equipo** podés ponerle otro PIN a alguien o volverlo a 0000 si se lo olvida.

Vos cambiás tu clave en **Equipo → Cambiar mi clave**. Si algún día la perdés, podés cargar `ADMIN_PIN` en Vercel (opcional) para entrar y crear otra.

**Excepciones por persona** (se cargan en `lib/defaults.js`, en la persona): `extraDates` (días sueltos antes de entrar fija), `weekHours` (horas de una semana puntual, clave = lunes de esa semana) y `maxEndOn` (hasta qué hora puede salir un día puntual).

## Cómo funciona

- **Hoy** es la solapa que se abre por defecto: quién trabaja hoy en cada local, quién está ahora, si el día está cubierto y un formulario para registrar horas extra.
- **Pantalla general del local:** botón en la pantalla de inicio, entra directo sin código. Queda abierta en la tablet o PC del local mostrando el día (se actualiza sola cada 5 minutos). Ahí cada uno registra sus horas extra con su nombre y PIN; no se pueden cambiar horarios.
- **Horas extra:** quedan pendientes hasta que las aprobás o rechazás en Panel → Horas extra. Salen en el mail semanal y en el CSV (tipo "hora extra").

- Cada persona entra con su nombre y PIN de 4 números, elige día libre, entrada y salida, y ve en cada día cuánta gente falta (rojo) y un botón "Cubrir lo que falta".
- No puede confirmar si: no llega a sus horas semanales, no tiene día libre, no respeta las 12 h de descanso, sale más tarde de lo permitido o no trabaja ningún fin de semana.
- Los turnos de más de 7 h (de entrada a salida) son horario cortado; los de hasta 7 h van corridos (17 a 00 son 7 h trabajadas): incluyen 1 h de corte en la que la persona no está en el local y que no cuenta como trabajada (10 a 19 son 8 h trabajadas). Cada uno elige a qué hora corta (por defecto, a las 13). La cobertura del local no cuenta a la persona durante el corte. Se configura con `breakAfter` y `breakHours` en las reglas.
- Tampoco puede confirmar si su horario deja sin cubrir más de lo que el resto del equipo puede completar. En ese caso se le propone una combinación sugerida; si no puede cumplirla, "Confirmar igual y avisar a Martín" deja marcada la semana.
- Todo lo que se guarda queda en el **Registro** del panel (quién, cuándo, qué horario).
- Mails automáticos: jueves 12:00 (estado de la semana que viene) y domingo 20:00 (cierre de la semana, archivada). Desde el panel también podés pedirte el resumen cuando quieras.
- **CSV para el reloj**: una fila por persona y día con entrada, salida y horas.

## Vista para Juanma y Feli

Link de solo lectura en `/jefes/?k=...`: horarios de la semana por local, cobertura contra el mínimo, quién confirmó y horas extra. Martín lo copia desde **Panel → Equipo → Vista para Juanma y Feli**. Para invalidar los links viejos, cambiar `jefes-v1` en `lib/auth.js`.

## Etapas y requisitos

Están cargadas: La Barra (noviembre; 1–11/12; 12–13/12; 14–20/12: viernes a domingo hasta las 22, lunes a jueves hasta las 19, libres solo entre lunes y miércoles; **21–24/12: todos los días de 10 a 22, hasta nuevo aviso**; **25/12 de 15 a 22; desde el 26/12 de 10 a 00:00 (26/12–6/1 de corrido opcional)**) y Kul (1–14/12 hasta las 21, 15/12–15/2 hasta las 23). Se editan en el panel, pestaña **Etapas**. Después del 17/1 en La Barra no hay requisitos cargados.

Una etapa puede traer `friday` (horario propio de los viernes; si no, usa el de `weekday`) y `offDays` (días en que se puede marcar el libre, 0 = lunes ... 6 = domingo).

## Probar en tu computadora

    node dev.js        # abre http://localhost:3000, sin base real (usa memoria)
    npm test           # simula la carga de un equipo y muestra qué queda sin cubrir

Necesita Node 20 o más. No tiene dependencias.

# Mobile — Resolveaí (Expo)

App Expo Router alinhado ao hi-fi de **47 telas** ([aceite visual](../../docs/MVP%20design%20completo%20e%20fluxos%20fechados/Resolveai%20App.dc.html)).  
Tokens: Archivo + Instrument Sans, cream/ink/brand. Regras: [`docs/PRODUTO.md`](../../docs/PRODUTO.md). Matriz: [`docs/TELAS_E_FLUXOS.md`](../../docs/TELAS_E_FLUXOS.md).

## Setup

```bash
cd apps/mobile
cp .env.example .env   # opcional
npm start
```

Variáveis:
- `EXPO_PUBLIC_API_URL` — produção: `https://api-resolveai.registraae.com` (também setado em `eas.json` preview/production). Dev local: `http://<LAN-IP>:8000`
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` — mapa do raio (B8). No **web**, habilita Maps JS (senão usa embed). No **Android**, a tela de categorias usa **Maps Static API** (imagem) com essa key no JS — não depende da key no `AndroidManifest`, então não crasha. No **iOS**, usa MapView/Apple Maps. Ative no Google Cloud: Maps JavaScript API (web) + Maps Static API (Android). Para MapView nativo no Android no futuro: `npx expo prebuild --platform android` (o `app.config.ts` injeta a key no manifest).

### Push (expo-notifications + Expo Push Service)

O app registra o **Expo Push Token** no FastAPI (`POST /api/notifications/register-device`) após o login. O backend envia pelo Expo Push Service (FCM no Android, APNs no iOS).

1. Confirme `extra.eas.projectId` em `app.json` (já existe).
2. **Android:** credenciais FCM no [Expo dashboard](https://expo.dev) (EAS) ou `google-services.json` em build local (`android.googleServicesFile` no `app.json`).
3. **iOS:** chave APNs no Apple Developer / EAS.
4. Opcional no backend: `EXPO_ACCESS_TOKEN` (access token da conta Expo).
5. Depois de adicionar/alterar `google-services.json`, rode **`npx expo prebuild --platform android`** (ou garanta o plugin `com.google.gms.google-services` no Gradle) e só então `npm run build:android:release`. Só rodar `gradlew` sem isso **não** inclui o Firebase — o app não gera token e `user_devices` fica vazia.
6. Push remoto **não funciona no Expo Go Android** — use development build ou APK.

Fluxo: login → permissão → token → backend. Ao publicar um pedido, o matching notifica os dispositivos ativos dos prestadores elegíveis. Toque na notificação abre a tela do pedido.

### APK menor (release)

O APK “gordo” (~110 MB) inclui libs **x86/x86_64** (emulador). Em release usamos só ARM + minify:

```bash
npm run build:android:release        # APKs arm64 + armeabi-v7a separados
npm run build:android:release:arm64  # só arm64 (celulares modernos, menor)
npm run build:android:bundle         # AAB p/ Play Store (Play entrega só a ABI do aparelho)
```

Saída típica: `android/app/build/outputs/apk/release/app-arm64-v8a-release.apk`

## Mapa de telas (status)

| Código | Rota | Status |
|--------|------|--------|
| A1 | `/` | ✅ Entrada |
| A2 | `/(contratante)` | ✅ Home categorias |
| A3 | `/(contratante)/descrever` | ✅ Fotos + endereços salvos |
| A4 | `/(contratante)/pedido/[id]` | ✅ Publicado |
| A5 | `…/orcamentos` | ✅ Ranking por perfil completo |
| A6 | `/(contratante)/prestador/[id]` | ✅ Perfil prestador |
| A7 | `/(contratante)/checkout/[orderId]` | ⚠️ PIX ok; cartão UI “em breve” |
| A8 | `…/andamento` | ✅ + link chamado/chat |
| A9 | `…/recibo` | ✅ Reviews + split manager/referrer |
| A10 | `…/chat` | ✅ API sync; lock em DONE/CANCELED |
| A11 | `/(contratante)/pedidos` | ✅ Filtros Todos / Andamento / Concluídos |
| A12 | `…/chamado` | ✅ Abre disputa (API) |
| A13 | `/(contratante)/conta` | ✅ Endereços + PIX salvos |
| A14–A16 | `/login`, `/cadastro`, `/recuperar-senha`, `/nova-senha` | ✅ Auth e-mail/senha (não SMS) |
| B1/B2 | `/prestador-codigo` | ✅ Código indicação → onboarding |
| B3 | `/(prestador)` | ✅ Demandas |
| B4 | `/(prestador)/orcar/[id]` | ✅ Gate KYC |
| B5 | `/(prestador)/job/[id]` | ✅ Job + fotos antes/depois |
| B6 | `/(prestador)/carteira` | ✅ Carteira |
| B7–B10 | `/onboarding/*` | ✅ KYC com fotos reais; fila D6 com preview |
| B11 | `/(prestador)/jobs` | ✅ Agendados / Orçados / Concluídos |
| B12 | `…/job/[id]/chat` | ✅ API sync + chips a caminho |
| B13 | `/(prestador)/conta` | ✅ Bio/fotos na API |

Auth: e-mail/senha. Indicação: código de **gerente** ou **prestador** (split em `PRODUTO.md`).  
Chamado ≠ pedido: disputa trava repasse até o admin decidir em `/admin/chamados`.

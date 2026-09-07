export const MODULES = {
  bookings: {
    label: 'Agenda',
    description: 'Appointments, schedule, staff assignments',
  },
  crm: {
    label: 'Clientes',
    description: 'Client cards, visit history, tags and notes',
  },
  pos: {
    label: 'PDV / Caixa',
    description: 'Sales, payments, receipts',
  },
  inventory: {
    label: 'Estoque',
    description: 'Stock, products, low-stock alerts',
  },
  notifications: {
    label: 'Lembretes',
    description: 'WhatsApp, Telegram, Email reminders',
  },
} as const

export type ModuleKey = keyof typeof MODULES

export function isModuleEnabled(enabledModules: string[], module: ModuleKey): boolean {
  return enabledModules.includes(module)
}

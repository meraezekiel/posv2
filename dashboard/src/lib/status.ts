export const isStruck = (status: string) => status === 'Voided' || status === 'Refunded'
export const badgeClass = (status: string) => `badge ${status.toLowerCase().replace(/\s+/g, '-')}`

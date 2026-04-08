import { get } from '@/api/client'
import { Brand } from '@/types/domain'

export const getBrands = (osType?: 'android'): Promise<Brand[]> =>
  get<Brand[]>('/brands', osType ? { os_type: osType } : undefined)

export const getBrandBySlug = (slug: string): Promise<Brand> =>
  get<Brand>(`/brands/${slug}`)

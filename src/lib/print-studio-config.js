import prisma from '@/lib/prisma';
import {
  DEFAULT_PRINT_STUDIO_CONFIG,
  mergeStudioConfig,
} from '@/lib/print-studio-defaults';

export { DEFAULT_PRINT_STUDIO_CONFIG, mergeStudioConfig };

export async function getPrintStudioConfig() {
  try {
    const row = await prisma.printStudioConfig.findUnique({
      where: { id: 'default' },
    });

    if (!row || !row.layout) {
      return mergeStudioConfig(null);
    }

    const parsed = JSON.parse(row.layout);
    return mergeStudioConfig(parsed);
  } catch (err) {
    console.error('Error loading PrintStudioConfig:', err);
    return mergeStudioConfig(null);
  }
}

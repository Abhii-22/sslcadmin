export const mediums = [
  { value: 'kn', label: 'Kannada' },
  { value: 'en', label: 'English' },
  { value: 'both', label: 'Both mediums' },
];
export const mediumLabel = (value) => mediums.find((m) => m.value === value)?.label ?? value;

export const paperTypes = [
  { value: 'previous', label: 'Previous year' },
  { value: 'preparatory', label: 'Preparatory' },
];
export const paperTypeLabel = (value) => paperTypes.find((t) => t.value === value)?.label ?? value;

export const statuses = [
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
];

export const dateText = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

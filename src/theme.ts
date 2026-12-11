export const colors = {
  primary: '#2563eb', primaryDark: '#1e40af', primarySoft: '#eff6ff',
  bg: '#f8fafc', card: '#ffffff', border: '#e2e8f0',
  text: '#0f172a', muted: '#64748b',
  success: '#16a34a', successSoft: '#dcfce7',
  warn: '#d97706', warnSoft: '#fef3c7',
  danger: '#dc2626', dangerSoft: '#fee2e2',
  info: '#0284c7', infoSoft: '#e0f2fe',
};

// Status colours for document requests and incident reports.
export const statusStyle = (status: string) => {
  switch (status) {
    case 'Approved': case 'Released': case 'Resolved': case 'Closed': case 'Completed': case 'Verified':
      return { fg: colors.success, bg: colors.successSoft };
    case 'Scheduled': case 'Processing': case 'Under Mediation': case 'Under Investigation': case 'Ongoing':
      return { fg: colors.info, bg: colors.infoSoft };
    case 'Denied': case 'Cancelled': case 'Dismissed':
      return { fg: colors.danger, bg: colors.dangerSoft };
    default: // Pending, Open
      return { fg: colors.warn, bg: colors.warnSoft };
  }
};

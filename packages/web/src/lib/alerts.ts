import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

const isDark = () => document.documentElement.classList.contains('dark');

export const showAlert = (title: string, icon: 'success' | 'error' | 'warning' | 'info' | 'question' = 'error') => {
  return MySwal.fire({
    title,
    icon,
    background: isDark() ? '#1e293b' : '#ffffff',
    color: isDark() ? '#f8fafc' : '#0f172a',
    confirmButtonColor: '#3b82f6',
    customClass: {
      popup: 'rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl',
      confirmButton: 'rounded-xl font-bold px-6 py-2.5',
    }
  });
};

export const showConfirm = async (title: string, text: string = "This action cannot be undone.") => {
  const result = await MySwal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    background: isDark() ? '#1e293b' : '#ffffff',
    color: isDark() ? '#f8fafc' : '#0f172a',
    confirmButtonColor: '#ef4444',
    cancelButtonColor: isDark() ? '#475569' : '#94a3b8',
    confirmButtonText: 'Yes, proceed',
    cancelButtonText: 'Cancel',
    customClass: {
      popup: 'rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl',
      confirmButton: 'rounded-xl font-bold px-6 py-2.5 shadow-lg shadow-red-500/20 w-full sm:w-auto mt-2',
      cancelButton: 'rounded-xl font-bold px-6 py-2.5 w-full sm:w-auto mt-2',
      actions: 'flex flex-col sm:flex-row gap-3 w-full justify-end mt-6'
    }
  });
  return result.isConfirmed;
};

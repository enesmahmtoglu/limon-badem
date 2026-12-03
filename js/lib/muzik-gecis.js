// Ana şarkının hedef sesi. Spotify çalarken tamamen susar; mektup okunurken kısılır.
export const SES = { normal: .7, kisik: .25, sessiz: 0 };
export function musicTarget({ ducked, spotify }) {
  if (spotify) return SES.sessiz;
  return ducked ? SES.kisik : SES.normal;
}

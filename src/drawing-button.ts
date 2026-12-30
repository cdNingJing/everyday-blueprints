export function handleDrawingButton(button: HTMLElement, action: () => void) {
  button.onpointerup = (e) => {
    if (e.pointerType !== 'touch' || !e.isPrimary) return
    if (button.contains(document.elementFromPoint(e.clientX, e.clientY))) action()
  }
  button.onclick = (e) => {
    if (e.pointerType !== 'touch') action()
  }
}

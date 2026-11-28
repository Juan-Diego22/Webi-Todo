import webiIcon from '../assets/webi-icon.png'

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <img src={webiIcon} alt="" className="h-8 w-auto" />
      <span className="font-brand text-xl font-bold leading-none tracking-tight text-white">
        webi <span className="text-brand-400">todo</span>
      </span>
    </div>
  )
}

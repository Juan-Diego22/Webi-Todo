import { observer } from 'mobx-react-lite'
import { useStores } from '../stores/useStores'
import { Logo } from './Logo'
import { UserAvatar } from './UserAvatar'

export const Header = observer(function Header() {
  const { sessionStore } = useStores()
  const user = sessionStore.user

  return (
    <header className="border-b border-navy-700 bg-navy-950">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <div className="flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-2.5">
              {user.avatarUrl && <UserAvatar key={user.avatarUrl} url={user.avatarUrl} />}
              <div className="flex min-w-0 max-w-40 flex-col leading-tight sm:max-w-xs">
                <span className="truncate text-sm text-white">{user.displayName}</span>
                {user.email && user.email !== user.displayName && (
                  <span className="truncate text-xs text-navy-500">{user.email}</span>
                )}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => sessionStore.signOut()}
            className="rounded-lg border border-navy-700 px-3 py-1.5 text-sm text-navy-500 transition-colors hover:border-brand-400 hover:text-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  )
})

import { Link } from 'react-router-dom'
import './Button.css'

/**
 * Reusable button. Pass `to` for a router link, otherwise renders a <button>.
 * variant: 'primary' (saffron) | 'secondary' (navy outline) | 'ghost'
 */
function Button({ to, variant = 'primary', size = 'md', icon, children, ...rest }) {
  const className = `btn btn--${variant} btn--${size}`

  if (to) {
    return (
      <Link to={to} className={className} {...rest}>
        <span>{children}</span>
        {icon}
      </Link>
    )
  }

  return (
    <button className={className} {...rest}>
      <span>{children}</span>
      {icon}
    </button>
  )
}

export default Button
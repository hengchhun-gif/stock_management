import { ArrowDown, ArrowUpRight, Search, PawPrint } from 'lucide-react'
import { Link } from 'react-router-dom'
import './Storefront.css'
import { useAuth } from '../../hooks/useAuth'

export default function Storefront({ store, search, onSearch, onLogin, onLogout, children }) {
    const { user } = useAuth()
    return <main id="home" className="storefront">
        <div className="shop-hero">
            <header className="shop-bar">
                <a href="#home" className="shop-brand">
                    <img src={store?.logo || '/store-logo.svg'} alt="" className={store?.logo ? '' : 'grayscale'}/>
                    {store?.store_name || 'Store'}
                </a>
                <nav aria-label="Store" className="hidden sm:flex gap-10">
                    <a href="#home">Home</a>
                    <a href="#products">Products</a>
                </nav>
                <div className="flex items-center gap-2">
                    <a href="#shop-search" className="shop-circle" aria-label="Search products"><Search size={17}/></a>
                    {user ? <>
                        <Link className="shop-circle" aria-label="My profile" to="/profile">{user.name.slice(0,1)}</Link>
                        <button className="shop-login" onClick={onLogout}>Log out</button>
                    </> : <button className="shop-login" onClick={onLogin}>Log in</button>}
                </div>
            </header>
            <h1 className="shop-headline">
                <span className="flex justify-center items-center gap-[.16em]">Happy
                    <img src={store?.cover || '/store-cover.png'} alt="" fetchPriority="high"
                        style={{objectPosition: store?.cover ? 'center' : 'right center'}}/>
                    Pets</span>
                <span>Happy Homes</span>
            </h1>
            <div className="shop-actions">
                <a className="shop-primary" href="#products">Shop now <ArrowUpRight size={18}/></a>
                <a href="#shop-search" className="flex items-center gap-3">Search <span className="shop-circle"><Search size={16}/></span></a>
            </div>
            <div className="shop-strip">
                <PawPrint size={24} aria-hidden="true"/>
                <p>{store?.store_description}</p>
                <a href="#products" className="flex items-center gap-3"><span className="hidden sm:inline">Scroll down</span>
                    <span className="shop-circle"><ArrowDown size={18} aria-label="Scroll to products"/></span>
                </a>
            </div>
        </div>
        <section id="products" className="shop-products" aria-labelledby="products-title">
            <span className="shop-label">Our products</span>
            <h2 id="products-title">Find the perfect products<br/>for your pets</h2>
            <form role="search" onSubmit={onSearch}>
                <Search size={20} aria-hidden="true"/>
                <input id="shop-search" key={search} type="search" name="search" aria-label="Search products"
                    placeholder="Search products…" maxLength={100} defaultValue={search}/>
                <button className="shop-primary">Search</button>
            </form>
            <div aria-live="polite">{children}</div>
        </section>
    </main>
}

import styles from '../styles/Home.module.css'
import Header from '../components/Header.jsx'
import NavBar from '../components/NavBar.jsx'

function Home() {
  return (
    <>
      <NavBar />
      <div className={styles.container}>
        <Header />
      </div>
    </>
  )
}

export default Home
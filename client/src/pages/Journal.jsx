import styles from '../styles/Home.module.css'
import NavBar from '../components/NavBar.jsx'

function Journal() {
  return (
    <>
      <NavBar />
      <div className={styles.container}>
        <h1>Journal Page</h1>
      </div>
    </>
  )
}

export default Journal
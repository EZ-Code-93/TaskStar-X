import styles from '../styles/Assistant.module.css'
import NavBar from '../components/NavBar.jsx'

function Assistant() {
  return (
    <>
      <NavBar />
      <div className={styles.container}>
        <h1>Assistant</h1>
      </div>
    </>
  )
}

export default Assistant
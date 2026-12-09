import styles from '../styles/Profile.module.css'
import NavBar from '../components/NavBar.jsx'

function Profile() {
  return (
    <>
      <NavBar />
      <div className={styles.container}>
        <h1>Profile</h1>
      </div>
    </>
  )
}

export default Profile
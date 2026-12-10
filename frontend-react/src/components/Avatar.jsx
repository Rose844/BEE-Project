// Shows the uploaded profile picture, or the first letter of the name if there is none.
export default function Avatar({ name, picture, className }) {
  return (
    <div className={className}>
      {picture ? <img className="avatar-img" src={picture} alt="" /> : name.charAt(0).toUpperCase()}
    </div>
  );
}

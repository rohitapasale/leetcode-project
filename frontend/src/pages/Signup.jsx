import { useForm } from "react-hook-form" ;

 export default function Signup()
{
    const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

   function submit(data) {
        console.log(data) ;
        
       }

    return(
       <>

      <div className="flex justify-center items-center min-h-screen">

       <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4 [&_input]:border-2 [&_input]:border-black"  >
    <label htmlFor="email"> enter email </label>
    <input type="text" id="email" {...register("email")} />

    <label htmlFor="username"> enter username</label>
    <input type="text" id="username" {...register("username")} />

    <label htmlFor="password">enter password</label>
    <input type="password" id="password" {...register("password")} />
    <button type="submit" className="btn btn-primary">Submit</button>
       </form>
       </div>
       </>
    )
}
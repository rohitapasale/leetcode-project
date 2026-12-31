import { useForm } from "react-hook-form" ;
import { email, z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
 export default function Signup()
{


   const user_schema = z.object(
      {
         email:z.email("enter valid mail"),
         username:z.string().min("length should 3").max("max length should 8"),
         password:z.string().min(8)

         
      }
   )
    const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm(
   {
      resolver:zodResolver(user_schema)
   }
  );

   function submit(data) {
        console.log(data) ;
        
       }

    return(
       <>

      <div className="flex justify-center items-center min-h-screen">

       <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4 [&_input]:border-2 [&_input]:border-black"  >
    <label htmlFor="email"> enter email </label>
    <input type="email" id="email" {...register("email")}  />
    <span>{errors.email?.message}</span>

    <label htmlFor="username"> enter username</label>
    <input type="text" id="username" {...register("username")} />
      <span>{errors.username?.message}</span>

    <label htmlFor="password">enter password</label>
    <input type="password" id="password"  {...register("password")}/>
  <span>{errors.password?.message}</span>

    <button type="submit" className="btn btn-primary">Submit</button>
       </form>
       </div>
       </>
    )
}
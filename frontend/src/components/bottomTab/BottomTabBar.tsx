import { useState } from 'react';
import LinkItem from '../sideBar/LinkItem';
import { navItems } from '../sideBar/NavPaths';
// import { FaPlus } from "react-icons/fa6";
// import { Link } from 'react-router-dom';
import { HiMenuAlt3 } from "react-icons/hi";

export const BottomTabBar = () => {
const [isTabHeightExpanded, setTabHeightExpand] = useState<boolean>(false);
const homePage = navItems.filter((item) => item.category === "homePage");
	
const tabStype = ()=> {

}

return (
	<div className={`fixed bottom-0 w-full left-0 ${isTabHeightExpanded ? 'h-32' : 'h-16'} rounded-t-2xl py-2 bg-white  dark:bg-light-dark box-shadow`}>
		<nav className="flex space-y-1 justify-evenly">
		<LinkItem navs={homePage} title="" slice={[0,2]} /> 

		{/* <Link to={`/add/category`}>
		<div 
			className='lg:hidden -mt-6 h-14 w-14 rounded-full bg-yellow-500 text-white flex justify-center items-center shadow-md'>
			<FaPlus size={22}/>
		</div>
		</Link> */}
		
		<LinkItem navs={homePage} title="" slice={[2,4]} />

		<div className="flex flex-col lg:flex-row items-center justify-center lg:justify-start w-14 lg:px-1">
              <div 
			  	onClick={() => setTabHeightExpand(!isTabHeightExpanded)} 
				className={`text-2xl ${isTabHeightExpanded ? 'text-blue-500' : 'text-white'}`}>
					<HiMenuAlt3/>
				</div>
              <div className="text-xs lg:px-7 dark:text-white">More</div>
        </div>
		
	</nav>
	</div>
)
}

export default BottomTabBar;